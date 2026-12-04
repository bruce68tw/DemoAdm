using System.ComponentModel.DataAnnotations;

namespace DemoAdm.Models
{
    public class ImpDataDictVo
    {
        [Required]
        [StringLength(30)]
        public string Fid { get; set; } = "";

        [Required]
        [StringLength(30)]
        public string Name { get; set; } = "";

        [Required]
        [StringLength(20)]
        public string DataType { get; set; } = "";

        public bool Nullable { get; set; } = false;

        [StringLength(100)]
        public string DefaultValue { get; set; } = "";

        [StringLength(255)]
        public string Note { get; set; } = "";

        /*
        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            //when validate fail.
            yield return new ValidationResult(
                $"Error Msg",
                new[] { nameof(field name) });
        }
        */

    }//class
}