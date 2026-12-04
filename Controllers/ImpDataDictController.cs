using Base.Enums;
using BaseApi.Attributes;
using BaseWeb.Controllers;
using DemoAdm.Services;
using Microsoft.AspNetCore.Mvc;

namespace DemoAdm.Controllers
{
    [XgProgAuth]
    public class ImpDataDictController : XgImportCtrl 
    {
        public ImpDataDictController()
        {
            ImportType = "DataDict";
        }

        [HttpPost]
		[XgProgAuth(CrudEnum.Create)]
		public override async Task<JsonResult> Import(IFormFile file)
        {
            var model = await new ImpDataDictSvc().ImportA(file, _Xp.DirDataDict);
            return Json(model);
        }

    }//class
}