using Base.Models;
using Base.Services;
using BaseApi.Services;
using DemoAdm.Enums;
using DemoAdm.Models;
using MsOffice.Models;
using MsOffice.Services;

namespace DemoAdm.Services
{
    public class ImpDataDictSvc
    {
        /// <summary>
        /// import excel file
        /// </summary>
        /// <param name="file"></param>
        /// <returns>ResultImportDto</returns>
        public async Task<ResultImportDto> ImportA(IFormFile file, string dirUpload)
        {
            var importDto = new ExcelImportDto<ImpDataDictVo>()
            {
                ImportType = ImportTypeEstr.DataDict,
                TplPath = _Fun2.GetTplPath("DataDict.xlsx", false),
                FnSaveImportRowsA = FnSaveImportRowsA,
                CreatorName = _Fun.GetBaseUser().UserName,
                ExcelFids = ["TableType", "Code", "Name", "DataType", "Nullable", "DefaultValue", "Note"],
            };
            return await _HttpExcel.ImportByFileA(file, dirUpload, importDto);
        }

        /// <summary>
        /// check & save DB
        /// </summary>
        /// <param name="okRows"></param>
        /// <returns>list error/empty, 對應okRows </returns>
        private async Task<List<string>> FnSaveImportRowsA(List<ImpDataDictVo> okRows)
        {
            var db = new Db();
            var errors = new List<string>();
            foreach (var row in okRows)
            {
                //資料已經存在
                var fid = await db.GetStrA("select Fid from dbo.DataDict where Fid=@Fid", ["Fid", row.Fid]);
                if (!string.IsNullOrEmpty(fid))
                {
                    errors.Add("資料已經存在。");
                    continue;
                }

                //TableType 不正確
                var sql = @"
insert into dbo.DataDict(Fid, Name, DataType, Nullable, DefaultValue, Note)
values(@Fid, @Name, @DataType, @Nullable, @DefaultValue, @Note)
";
                await db.ExecSqlA(sql, ["Fid", row.Fid, "Name", row.Name, "DataType", row.DataType,
                    "Nullable", row.Nullable, "DefaultValue", row.DefaultValue, "Note", row.Note]);
                errors.Add(db.GetError());
            }
            await db.DisposeAsync();
            return errors;
        }
    } //class
}