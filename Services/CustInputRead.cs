using Base.Models;
using BaseWeb.Models;
using BaseWeb.Services;
using Newtonsoft.Json.Linq;

namespace DemoAdm.Services
{
    public class CustInputRead
    {
        private readonly ReadDto dto = new()
        {
            ReadSql = @"
select * from dbo.CustInput
order by Id
",
            Items = [
                new() { Fid = "FldText" },
            ],
        };

        public async Task<JObject?> GetPageA(DtDto dt)
        {
            return await new CrudReadSvc().GetPageA(dto, dt);
        }

    } //class
}
